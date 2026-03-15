import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { Download } from 'lucide-react';
import { exportChart } from '../utils/chartExport';
import type { CohortRetention } from '../types';

interface RetentionHeatmapProps {
  data: CohortRetention[];
}

export const RetentionHeatmap: React.FC<RetentionHeatmapProps> = ({ data }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [tooltip, setTooltip] = useState<{ visible: boolean; x: number; y: number; content: string }>({
    visible: false,
    x: 0,
    y: 0,
    content: ''
  });

  useEffect(() => {
    if (!data.length || !svgRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove(); // Clear previous render

    // Dimensions and margins
    const margin = { top: 60, right: 40, bottom: 80, left: 100 };
    const width = 800 - margin.left - margin.right;
    const height = Math.max(400, data.length * 40) - margin.top - margin.bottom;

    // Update SVG dimensions
    svg.attr('width', width + margin.left + margin.right)
       .attr('height', height + margin.top + margin.bottom);

    const g = svg.append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Prepare data for heatmap
    const periods = ['period0', 'period1', 'period2', 'period3', 'period4', 'period5', 'period6'] as const;
    const periodLabels = ['Month 0', 'Month 1', 'Month 2', 'Month 3', 'Month 4', 'Month 5', 'Month 6+'];

    const heatmapData = data.flatMap((cohort, cohortIndex) =>
      periods.map((period, periodIndex) => ({
        cohort: cohort.cohort,
        period: periodLabels[periodIndex],
        value: cohort[period],
        cohortIndex,
        periodIndex,
        customerCount: cohort.customerCount
      }))
    );

    // Scales
    const xScale = d3.scaleBand()
      .domain(periodLabels)
      .range([0, width])
      .padding(0.05);

    const yScale = d3.scaleBand()
      .domain(data.map(d => d.cohort))
      .range([0, height])
      .padding(0.05);

    // Color scale
    const colorScale = d3.scaleSequential(d3.interpolateRdYlGn)
      .domain([0, 100]);

    // Create cells
    g.selectAll('.heatmap-cell')
      .data(heatmapData)
      .enter()
      .append('rect')
      .attr('class', 'heatmap-cell')
      .attr('x', d => xScale(d.period) || 0)
      .attr('y', d => yScale(d.cohort) || 0)
      .attr('width', xScale.bandwidth())
      .attr('height', yScale.bandwidth())
      .attr('fill', d => colorScale(d.value))
      .attr('stroke', 'white')
      .attr('stroke-width', 1)
      .style('cursor', 'pointer')
      .on('mouseenter', function(event, d) {
        d3.select(this)
          .attr('stroke', '#374151')
          .attr('stroke-width', 2);

        const rect = (event.target as SVGRectElement).getBoundingClientRect();
        setTooltip({
          visible: true,
          x: rect.left + rect.width / 2,
          y: rect.top - 10,
          content: `${d.cohort} ${d.period}: ${d.value.toFixed(1)}% retention (${d.customerCount} customers)`
        });
      })
      .on('mouseleave', function() {
        d3.select(this)
          .attr('stroke', 'white')
          .attr('stroke-width', 1);

        setTooltip(prev => ({ ...prev, visible: false }));
      });

    // Add text labels on cells
    g.selectAll('.cell-text')
      .data(heatmapData)
      .enter()
      .append('text')
      .attr('class', 'cell-text')
      .attr('x', d => (xScale(d.period) || 0) + xScale.bandwidth() / 2)
      .attr('y', d => (yScale(d.cohort) || 0) + yScale.bandwidth() / 2)
      .attr('text-anchor', 'middle')
      .attr('dominant-baseline', 'middle')
      .style('font-size', '11px')
      .style('font-weight', '500')
      .style('fill', d => d.value > 50 ? 'white' : 'black')
      .style('pointer-events', 'none')
      .text(d => `${d.value.toFixed(0)}%`);

    // X-axis
    g.append('g')
      .attr('transform', `translate(0,${height})`)
      .call(d3.axisBottom(xScale))
      .selectAll('text')
      .style('font-size', '12px')
      .style('fill', '#4a5568');

    // Y-axis
    g.append('g')
      .call(d3.axisLeft(yScale))
      .selectAll('text')
      .style('font-size', '12px')
      .style('fill', '#4a5568');

    // Axis labels
    g.append('text')
      .attr('x', width / 2)
      .attr('y', height + 50)
      .attr('text-anchor', 'middle')
      .style('font-size', '14px')
      .style('font-weight', '600')
      .style('fill', '#2d3748')
      .text('Retention Period');

    g.append('text')
      .attr('x', -height / 2)
      .attr('y', -70)
      .attr('text-anchor', 'middle')
      .attr('transform', `rotate(-90, ${-height / 2}, -70)`)
      .style('font-size', '14px')
      .style('font-weight', '600')
      .style('fill', '#2d3748')
      .text('Acquisition Cohort');

    // Legend
    const legendWidth = 200;
    const legendHeight = 20;
    const legendScale = d3.scaleLinear()
      .domain([0, 100])
      .range([0, legendWidth]);

    const legend = g.append('g')
      .attr('transform', `translate(${width - legendWidth}, -40)`);

    // Legend gradient
    const defs = svg.append('defs');
    const gradient = defs.append('linearGradient')
      .attr('id', 'retention-gradient');

    gradient.selectAll('stop')
      .data(d3.range(0, 101, 10))
      .enter()
      .append('stop')
      .attr('offset', d => `${d}%`)
      .attr('stop-color', d => colorScale(d));

    legend.append('rect')
      .attr('width', legendWidth)
      .attr('height', legendHeight)
      .style('fill', 'url(#retention-gradient)')
      .attr('stroke', '#cbd5e0')
      .attr('stroke-width', 1);

    // Legend axis
    const legendAxis = d3.axisBottom(legendScale)
      .ticks(5)
      .tickFormat(d => `${d}%`);

    legend.append('g')
      .attr('transform', `translate(0,${legendHeight})`)
      .call(legendAxis)
      .selectAll('text')
      .style('font-size', '11px')
      .style('fill', '#4a5568');

    legend.append('text')
      .attr('x', legendWidth / 2)
      .attr('y', -5)
      .attr('text-anchor', 'middle')
      .style('font-size', '12px')
      .style('font-weight', '600')
      .style('fill', '#2d3748')
      .text('Retention Rate');

  }, [data]);

  const handleExport = () => {
    if (svgRef.current) {
      exportChart(svgRef.current, 'retention-heatmap.png');
    }
  };

  return (
    <div className="relative">
      <div className="flex justify-end mb-4">
        <button
          onClick={handleExport}
          className="flex items-center gap-2 px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
        >
          <Download className="w-4 h-4" />
          Export PNG
        </button>
      </div>

      <div className="overflow-x-auto">
        <svg ref={svgRef} className="block mx-auto" />
      </div>

      {tooltip.visible && (
        <div
          className="chart-tooltip"
          style={{
            left: tooltip.x,
            top: tooltip.y,
            transform: 'translate(-50%, -100%)'
          }}
        >
          {tooltip.content}
        </div>
      )}
    </div>
  );
};